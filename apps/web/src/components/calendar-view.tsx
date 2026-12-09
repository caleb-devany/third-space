"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  CATEGORY_META,
  WEEKDAY_SHORT,
  buildMonthGrid,
  fromISODate,
  isInRange,
  isSameMonth,
  monthLabel,
  todayISO,
  useMonthSummary,
  type DaySummary,
  type ExploreAction,
  type ExploreState,
} from "@third-space/shared";
import { useApp } from "@/lib/context";
import { Icon } from "./icon";

type Props = { state: ExploreState; dispatch: React.Dispatch<ExploreAction> };

export function CalendarView({ state, dispatch }: Props) {
  const { client } = useApp();
  const summary = useMonthSummary(client, state);
  const grid = buildMonthGrid(state.year, state.month);
  const today = todayISO();
  const monthKey = `${state.year}-${state.month}`;

  return (
    <section className="flex flex-1 flex-col rounded-3xl bg-navy/40 p-2 ring-1 ring-paper/5 sm:p-4" aria-label="Calendar">
      <div className="flex items-center justify-between px-2 pt-1 pb-3">
        <div className="flex items-center gap-3">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.h2
              key={monthKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="text-2xl font-bold tracking-tight sm:text-3xl"
            >
              {monthLabel(state.year, state.month)}
            </motion.h2>
          </AnimatePresence>
          {summary.isFetching && <Icon name="progress_activity" size={18} className="animate-spin text-paper/40" />}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => dispatch({ type: "goToToday" })}
            className="mr-1 rounded-full px-3 py-1.5 text-sm text-paper/70 hover:bg-paper/10"
          >
            Today
          </button>
          <IconButton label="Previous month" onClick={() => dispatch({ type: "shiftMonth", delta: -1 })}>
            <Icon name="chevron_left" size={22} />
          </IconButton>
          <IconButton label="Next month" onClick={() => dispatch({ type: "shiftMonth", delta: 1 })}>
            <Icon name="chevron_right" size={22} />
          </IconButton>
        </div>
      </div>

      {state.rangeMode && (
        <p className="mx-2 mb-3 rounded-2xl bg-cerulean/15 px-4 py-2 text-sm text-paper/90">
          {state.rangeAnchor ? "Now tap the last day of your range." : "Tap the first day of your range."}
        </p>
      )}

      <div className="grid grid-cols-7 px-1 pb-2 text-center text-xs tracking-[0.12em] text-paper/40 uppercase">
        {WEEKDAY_SHORT.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={monthKey}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="grid flex-1 grid-cols-7 grid-rows-6 gap-1 sm:gap-1.5"
        >
          {grid.flat().map((day) => (
            <DayCell
              key={day}
              day={day}
              inMonth={isSameMonth(day, state.year, state.month)}
              isToday={day === today}
              isPast={day < today}
              summary={summary.data?.days[day]}
              state={state}
              onTap={() => dispatch({ type: "tapDay", day })}
            />
          ))}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function DayCell({
  day,
  inMonth,
  isToday,
  isPast,
  summary,
  state,
  onTap,
}: {
  day: string;
  inMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  summary?: DaySummary;
  state: ExploreState;
  onTap: () => void;
}) {
  const inRange = isInRange(day, state.range);
  const isEdge = !!state.range && (day === state.range.start || day === state.range.end);
  const dimmed = !inMonth || (state.range && !inRange);
  const extra = summary ? summary.total - summary.preview.length : 0;

  return (
    <motion.button
      layoutId={`day-${day}`}
      onClick={onTap}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      aria-label={`${fromISODate(day).toDateString()}${summary ? `, ${summary.total} events` : ""}`}
      className={`group relative flex min-h-16 flex-col items-stretch overflow-hidden rounded-xl p-1.5 text-left transition-colors sm:min-h-28 sm:rounded-2xl sm:p-2 ${
        inRange ? "bg-yale/55" : "bg-paper/[0.03] hover:bg-paper/[0.07]"
      } ${isEdge ? "ring-2 ring-cerulean" : ""} ${dimmed ? "opacity-35" : ""} ${
        state.rangeMode ? "cursor-crosshair" : ""
      }`}
    >
      <span
        className={`mb-1 flex size-6 items-center justify-center rounded-full text-xs sm:size-7 sm:text-sm ${
          isToday ? "bg-cerulean font-bold" : isPast ? "text-paper/45" : "text-paper/85"
        }`}
      >
        {fromISODate(day).getDate()}
      </span>

      {summary && (
        <>
          {/* Phones: colored dots. Larger screens: title + venue preview. */}
          <div className="flex flex-col gap-1 sm:hidden">
            <div className="flex gap-0.5">
              {summary.preview.map((p) => (
                <span key={p.id} className="size-1.5 rounded-full" style={{ background: CATEGORY_META[p.category].color }} />
              ))}
            </div>
            <span className="text-[10px] text-paper/55">{summary.total}</span>
          </div>
          <ul className="hidden flex-col gap-1 sm:flex">
            {summary.preview.map((p) => (
              <li key={p.id} className="flex min-w-0 items-start gap-1.5">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[p.category].color }} />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[12px] text-paper/90">{p.title}</span>
                  <span className="block truncate text-[10.5px] text-paper/45">{p.venueName}</span>
                </span>
              </li>
            ))}
          </ul>
          {extra > 0 && <span className="mt-auto hidden pt-1 text-[11px] text-cerulean sm:block">+{extra} more</span>}
        </>
      )}
    </motion.button>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} className="rounded-full p-2 text-paper/80 transition hover:bg-paper/10">
      {children}
    </button>
  );
}
