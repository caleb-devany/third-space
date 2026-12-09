"use client";

import { motion, AnimatePresence } from "motion/react";
import { useApp } from "@/lib/context";
import { LogoMark } from "./logo";
import { Icon } from "./icon";

export function Header({ savedCount, onOpenMyEvents }: { savedCount: number; onOpenMyEvents: () => void }) {
  const { mode, profile } = useApp();
  return (
    <header className="sticky top-0 z-30 bg-gradient-to-b from-navy/90 to-prussian/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <LogoMark size={30} className="text-cerulean" />
          <span className="text-lg font-bold tracking-tight sm:text-xl">Third Space</span>
        </div>

        <div className="flex items-center gap-2">
          <AnimatePresence>
            {mode !== "unknown" && (
              <motion.span
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="hidden items-center gap-1.5 rounded-full border border-paper/10 px-2.5 py-1 text-xs text-paper/70 sm:flex"
                title={mode === "demo" ? "The API isn't running, so these are generated demo events." : "Connected to the Third Space API."}
              >
                <span className={`size-1.5 rounded-full ${mode === "api" ? "bg-emerald-400" : "bg-amber-400"}`} />
                {mode === "api" ? "Live data" : "Demo data"}
              </motion.span>
            )}
          </AnimatePresence>

          <button
            onClick={onOpenMyEvents}
            className="group flex items-center gap-2 rounded-full bg-paper/5 px-3.5 py-2 text-sm transition hover:bg-paper/10"
          >
            <Icon name="favorite" size={18} filled className="text-cerulean transition group-hover:scale-110" />
            <span>{profile ? "My events" : "Sign in"}</span>
            {savedCount > 0 && (
              <motion.span
                key={savedCount}
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                className="rounded-full bg-cerulean px-1.5 text-xs font-bold leading-5"
              >
                {savedCount}
              </motion.span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
