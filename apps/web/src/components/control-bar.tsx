"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CATEGORIES,
  CATEGORY_META,
  DATE_PRESETS,
  PRICE_OPTIONS,
  TIME_OPTIONS,
  RADIUS_OPTIONS,
  isInServiceArea,
  rangeLabel,
  useGeocodeSearch,
  type ExploreAction,
  type ExploreState,
  type IconName,
} from "@third-space/shared";
import { useApp } from "@/lib/context";
import { CategoryIcon } from "./category-icon";
import { Icon } from "./icon";

type Props = { state: ExploreState; dispatch: React.Dispatch<ExploreAction> };

const chipSpring = { type: "spring", stiffness: 420, damping: 30 } as const;

export function ControlBar({ state, dispatch }: Props) {
  const [open, setOpen] = useState(false);
  const activeCount =
    state.categories.length + (state.price !== "any" ? 1 : 0) + state.times.length + (state.range ? 1 : 0);

  return (
    <section className="flex flex-col gap-3 pt-2" aria-label="Search and filters">
      <AddressSearch state={state} dispatch={dispatch} />

      {/* Toolbar: filter sheet toggle, a few one-tap quick picks, then active filters as removable chips.
          Scrolls sideways on phones instead of wrapping. */}
      <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 pb-1 whitespace-nowrap sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition ${
            open ? "bg-cerulean text-paper" : "bg-paper/5 hover:bg-paper/10"
          }`}
        >
          <Icon name="tune" size={18} />
          Filters
          {activeCount > 0 && (
            <span className="rounded-full bg-paper px-1.5 text-xs font-bold leading-5 text-prussian">{activeCount}</span>
          )}
        </button>

        <QuickChip on={state.rangePreset === "today"} onClick={() => dispatch({ type: "applyPreset", preset: "today" })}>
          Today
        </QuickChip>
        <QuickChip on={state.rangePreset === "weekend"} onClick={() => dispatch({ type: "applyPreset", preset: "weekend" })}>
          This weekend
        </QuickChip>
        <QuickChip
          on={state.price === "free"}
          onClick={() => dispatch({ type: "setPrice", price: state.price === "free" ? "any" : "free" })}
        >
          Free
        </QuickChip>

        <span className="mx-1 hidden h-5 w-px bg-paper/10 sm:block" aria-hidden="true" />

        <AnimatePresence initial={false}>
          {state.rangeMode && (
            <Removable key="picking" onRemove={() => dispatch({ type: "toggleRangeMode" })} accent>
              <Icon name="calendar_month" size={16} />
              {state.rangeAnchor ? "Now tap an end date" : "Tap a start date"}
            </Removable>
          )}
          {state.range && !state.rangeMode && !["today", "weekend"].includes(state.rangePreset ?? "") && (
            <Removable key="range" onRemove={() => dispatch({ type: "clearRange" })} accent>
              <Icon name="calendar_month" size={16} />
              {rangeLabel(state.range)}
            </Removable>
          )}
          {state.categories.map((c) => (
            <Removable key={c} onRemove={() => dispatch({ type: "toggleCategory", category: c })}>
              <CategoryIcon category={c} size={16} />
              {CATEGORY_META[c].label}
            </Removable>
          ))}
          {state.times.map((t) => (
            <Removable key={t} onRemove={() => dispatch({ type: "toggleTime", time: t })}>
              {TIME_OPTIONS.find((o) => o.key === t)?.label}
            </Removable>
          ))}
          {state.price !== "any" && state.price !== "free" && (
            <Removable key="price" onRemove={() => dispatch({ type: "setPrice", price: "any" })}>
              {PRICE_OPTIONS.find((p) => p.key === state.price)?.label}
            </Removable>
          )}
          {state.origin && (
            <Removable key="radius" onRemove={() => dispatch({ type: "setOrigin", origin: null })}>
              Within {state.radiusMi} mi
            </Removable>
          )}
        </AnimatePresence>
      </div>

      {/* The filter sheet rolls out under the toolbar: a tab rail on the left, options on the right. */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <FilterSheet state={state} dispatch={dispatch} onDone={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

type Tab = "what" | "when" | "time" | "distance" | "price";
const TABS: { key: Tab; label: string; icon: IconName }[] = [
  { key: "what", label: "What", icon: "auto_awesome" },
  { key: "when", label: "When", icon: "calendar_month" },
  { key: "time", label: "Time", icon: "schedule" },
  { key: "distance", label: "Distance", icon: "near_me" },
  { key: "price", label: "Price", icon: "sell" },
];

function FilterSheet({ state, dispatch, onDone }: Props & { onDone: () => void }) {
  const [tab, setTab] = useState<Tab>("what");
  const counts: Record<Tab, number> = {
    what: state.categories.length,
    when: state.range ? 1 : 0,
    time: state.times.length,
    distance: state.origin ? 1 : 0,
    price: state.price !== "any" ? 1 : 0,
  };

  return (
    <div className="flex flex-col rounded-3xl bg-navy/70 ring-1 ring-paper/5">
      <div className="flex min-h-56">
        <nav className="flex w-28 shrink-0 flex-col gap-1 border-r border-paper/10 p-2 sm:w-36" aria-label="Filter types">
          {TABS.map(({ key, label, icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-current={tab === key}
              className="relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm"
            >
              {tab === key && (
                <motion.span
                  layoutId="filter-tab"
                  className="absolute inset-0 rounded-xl bg-yale"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              )}
              <Icon name={icon} size={18} filled={tab === key} className="relative text-paper/70" />
              <span className="relative">{label}</span>
              {counts[key] > 0 && <span className="relative ml-auto size-1.5 rounded-full bg-cerulean" />}
            </button>
          ))}
        </nav>

        <div className="relative min-w-0 flex-1 overflow-hidden p-4 sm:p-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {tab === "what" && <WhatTab state={state} dispatch={dispatch} />}
              {tab === "when" && <WhenTab state={state} dispatch={dispatch} onPick={onDone} />}
              {tab === "time" && <TimeTab state={state} dispatch={dispatch} />}
              {tab === "distance" && <DistanceTab state={state} dispatch={dispatch} />}
              {tab === "price" && <PriceTab state={state} dispatch={dispatch} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-paper/10 px-4 py-3">
        <button
          onClick={() => dispatch({ type: "clearFilters" })}
          className="rounded-full px-3 py-1.5 text-sm text-paper/60 hover:bg-paper/10 hover:text-paper"
        >
          Clear all
        </button>
        <button onClick={onDone} className="rounded-full bg-paper px-5 py-2 text-sm font-bold text-prussian transition hover:brightness-95">
          Done
        </button>
      </div>
    </div>
  );
}

const stagger = { show: { transition: { staggerChildren: 0.035 } } };
const flyIn = { hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0 } };

function WhatTab({ state, dispatch }: Props) {
  return (
    <motion.div className="flex flex-wrap gap-2" initial="hidden" animate="show" variants={stagger}>
      {CATEGORIES.map((c) => {
        const on = state.categories.includes(c);
        const meta = CATEGORY_META[c];
        return (
          <motion.button
            key={c}
            variants={flyIn}
            transition={chipSpring}
            whileTap={{ scale: 0.94 }}
            onClick={() => dispatch({ type: "toggleCategory", category: c })}
            aria-pressed={on}
            className="flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm transition-colors"
            style={{
              borderColor: on ? meta.color : "rgba(254,252,251,0.12)",
              backgroundColor: on ? `${meta.color}22` : "transparent",
            }}
          >
            <CategoryIcon category={c} size={18} />
            {meta.label}
          </motion.button>
        );
      })}
    </motion.div>
  );
}

function WhenTab({ state, dispatch, onPick }: Props & { onPick: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <motion.div className="flex flex-wrap gap-2" initial="hidden" animate="show" variants={stagger}>
        {DATE_PRESETS.map((p) => (
          <motion.button
            key={p.key}
            variants={flyIn}
            transition={chipSpring}
            onClick={() => dispatch({ type: "applyPreset", preset: p.key })}
            aria-pressed={state.rangePreset === p.key}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              state.rangePreset === p.key ? "border-cerulean bg-cerulean/20" : "border-paper/12 hover:bg-paper/5"
            }`}
          >
            {p.label}
          </motion.button>
        ))}
      </motion.div>
      <button
        onClick={() => {
          if (!state.rangeMode) dispatch({ type: "toggleRangeMode" });
          onPick();
        }}
        className="flex w-fit items-center gap-2 rounded-full px-1 text-sm text-cerulean hover:underline"
      >
        <Icon name="calendar_month" size={18} />
        {state.range && !state.rangePreset ? `${rangeLabel(state.range)} · change on calendar` : "Pick dates on the calendar"}
      </button>
    </div>
  );
}

function TimeTab({ state, dispatch }: Props) {
  return (
    <motion.div className="grid grid-cols-2 gap-2 lg:grid-cols-4" initial="hidden" animate="show" variants={stagger}>
      {TIME_OPTIONS.map((o) => {
        const on = state.times.includes(o.key);
        return (
          <motion.button
            key={o.key}
            variants={flyIn}
            transition={chipSpring}
            whileTap={{ scale: 0.96 }}
            onClick={() => dispatch({ type: "toggleTime", time: o.key })}
            aria-pressed={on}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border px-3 py-4 transition-colors ${
              on ? "border-cerulean bg-cerulean/15" : "border-paper/10 hover:bg-paper/5"
            }`}
          >
            <Icon name={o.icon} size={24} filled={on} className={on ? "text-cerulean" : "text-paper/60"} />
            <span className="text-sm font-semibold">{o.label}</span>
            <span className="text-xs text-paper/50">{o.hint}</span>
          </motion.button>
        );
      })}
    </motion.div>
  );
}

function DistanceTab({ state, dispatch }: Props) {
  return (
    <div className="flex flex-col gap-3">
      {!state.origin && (
        <p className="text-sm text-paper/60">Enter an address above, or use your location, to filter by distance.</p>
      )}
      <Segmented
        disabled={!state.origin}
        options={RADIUS_OPTIONS.map((r) => ({ key: r, label: `${r} mi` }))}
        value={state.radiusMi}
        onChange={(r) => dispatch({ type: "setRadius", radiusMi: r })}
      />
    </div>
  );
}

function PriceTab({ state, dispatch }: Props) {
  return (
    <Segmented
      options={PRICE_OPTIONS.map((p) => ({ key: p.key, label: p.label }))}
      value={state.price}
      onChange={(p) => dispatch({ type: "setPrice", price: p })}
    />
  );
}

function QuickChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      aria-pressed={on}
      className={`shrink-0 rounded-full px-4 py-2 text-sm transition-colors ${on ? "bg-yale ring-1 ring-cerulean" : "bg-paper/5 hover:bg-paper/10"}`}
    >
      {children}
    </motion.button>
  );
}

function Removable({ onRemove, children, accent }: { onRemove: () => void; children: React.ReactNode; accent?: boolean }) {
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={chipSpring}
      className={`flex shrink-0 items-center gap-1.5 rounded-full py-1 pr-1 pl-3 text-xs ${accent ? "bg-yale" : "border border-paper/10"}`}
    >
      {children}
      <button onClick={onRemove} className="rounded-full p-1 hover:bg-paper/10" aria-label="Remove filter">
        <Icon name="close" size={14} className="opacity-70" />
      </button>
    </motion.span>
  );
}

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`flex flex-wrap gap-1 rounded-2xl bg-prussian/60 p-1 ${disabled ? "opacity-40" : ""}`}>
      {options.map((o) => (
        <button
          key={String(o.key)}
          disabled={disabled}
          onClick={() => onChange(o.key)}
          aria-pressed={o.key === value}
          className="relative flex-1 rounded-xl px-3 py-2 text-sm whitespace-nowrap"
        >
          {o.key === value && (
            <motion.span
              layoutId={`seg-${options.map((x) => x.key).join("-")}`}
              className="absolute inset-0 rounded-xl bg-yale"
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
            />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function AddressSearch({ state, dispatch }: Props) {
  const { client } = useApp();
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const results = useGeocodeSearch(client, text);
  const placeholder = useRotatingPlaceholder(text.length === 0 && !focused);
  const boxRef = useRef<HTMLDivElement>(null);

  const useMyLocation = () => {
    if (!navigator.geolocation) return setError("Location isn't available in this browser.");
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (!isInServiceArea(p)) {
          setError("You're more than 50 miles from Boston. Try typing a Boston-area address.");
          setLocating(false);
          return;
        }
        const label = (await client.reverseGeocode(p).catch(() => null))?.label ?? "Your location";
        dispatch({ type: "setOrigin", origin: { ...p, label } });
        setText(label);
        setLocating(false);
      },
      () => {
        setError("Couldn't get your location. Check the browser's location permission.");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  };

  const suggestions = results.data ?? [];
  const showList = focused && text.length >= 3 && !state.origin && suggestions.length > 0;

  return (
    <div ref={boxRef} className="relative">
      <div className="flex items-center gap-2 rounded-full bg-paper/[0.06] py-1.5 pr-1.5 pl-4 ring-1 ring-paper/10 transition focus-within:ring-cerulean">
        {state.origin ? <Icon name="location_on" size={22} className="text-cerulean" /> : <Icon name="search" size={22} className="text-paper/50" />}
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (state.origin) dispatch({ type: "setOrigin", origin: null });
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={placeholder}
          aria-label="Address"
          className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none"
        />
        {text && (
          <button
            onClick={() => {
              setText("");
              dispatch({ type: "setOrigin", origin: null });
            }}
            className="rounded-full p-2 text-paper/60 hover:bg-paper/10"
            aria-label="Clear address"
          >
            <Icon name="close" size={18} />
          </button>
        )}
        <button
          onClick={useMyLocation}
          className="flex items-center gap-2 rounded-full bg-cerulean px-3.5 py-2 text-sm font-semibold transition hover:brightness-110"
        >
          {locating ? <Icon name="progress_activity" size={18} className="animate-spin" /> : <Icon name="my_location" size={18} />}
          <span className="hidden sm:inline">Use my location</span>
        </button>
      </div>

      {error && <p className="mt-2 pl-4 text-sm text-amber-300">{error}</p>}

      <AnimatePresence>
        {showList && (
          <motion.ul
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-3xl bg-navy p-1.5 shadow-2xl shadow-black/40 ring-1 ring-paper/10"
            role="listbox"
          >
            {suggestions.map((s) => (
              <li key={`${s.lat},${s.lng},${s.label}`}>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    dispatch({ type: "setOrigin", origin: s });
                    setText(s.label);
                    setFocused(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm hover:bg-yale/60"
                >
                  <Icon name="location_on" size={18} className="shrink-0 text-paper/50" />
                  {s.label}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

const PLACEHOLDERS = [
  "Where are you? Enter an address or neighborhood",
  "Try “Harvard Square”",
  "Try “Davis Square, Somerville”",
  "Try “Seaport, Boston”",
  "Try “Coolidge Corner”",
];

/** Cycles example searches in the placeholder while the field is empty and idle. */
function useRotatingPlaceholder(active: boolean) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setI((n) => (n + 1) % PLACEHOLDERS.length), 3200);
    return () => clearInterval(t);
  }, [active]);
  return active ? PLACEHOLDERS[i] : PLACEHOLDERS[0];
}
