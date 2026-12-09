"use client";

import { useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig } from "motion/react";
import { useExploreState, useSavedEvents, type EventItem } from "@third-space/shared";
import { AppProviders, useApp } from "@/lib/context";
import { Header } from "./header";
import { ControlBar } from "./control-bar";
import { CalendarView } from "./calendar-view";
import { DayView } from "./day-view";
import { MyEventsDrawer } from "./my-events";

export function App() {
  return (
    <AppProviders>
      {/* Respects the OS "reduce motion" setting everywhere. */}
      <MotionConfig reducedMotion="user">
        <Explore />
      </MotionConfig>
    </AppProviders>
  );
}

function Explore() {
  const { client, profile } = useApp();
  const [state, dispatch] = useExploreState();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const saved = useSavedEvents(client, profile);

  const onToggleSave = (e: EventItem) => {
    if (!profile) {
      setDrawerOpen(true); // prompt for a demo profile first
      return;
    }
    saved.toggleSaved(e);
  };

  const openSaved = (e: EventItem) => {
    const day = e.startsAt.slice(0, 10);
    setDrawerOpen(false);
    dispatch({ type: "openDay", day });
    dispatch({ type: "selectEvent", id: e.id });
  };

  return (
    <LayoutGroup>
      <div className="flex min-h-dvh flex-col">
        <Header savedCount={saved.saved.length} onOpenMyEvents={() => setDrawerOpen(true)} />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-3 pb-10 sm:px-6">
          <ControlBar state={state} dispatch={dispatch} />
          <CalendarView state={state} dispatch={dispatch} />
        </main>
      </div>

      <AnimatePresence>
        {state.selectedDay && (
          <DayView
            key="day-view"
            state={state}
            dispatch={dispatch}
            isSaved={saved.isSaved}
            onToggleSave={onToggleSave}
            keyboardEnabled={!drawerOpen}
          />
        )}
      </AnimatePresence>

      <MyEventsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        saved={saved.saved}
        onToggleSave={onToggleSave}
        onOpenEvent={openSaved}
      />
    </LayoutGroup>
  );
}
