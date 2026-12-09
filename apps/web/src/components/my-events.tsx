"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { longDayLabel, todayISO, type EventItem } from "@third-space/shared";
import { useApp } from "@/lib/context";
import { EventCard } from "./event-card";
import { Icon } from "./icon";

type Props = {
  open: boolean;
  onClose: () => void;
  saved: EventItem[];
  onToggleSave: (e: EventItem) => void;
  onOpenEvent: (e: EventItem) => void;
};

export function MyEventsDrawer({ open, onClose, saved, onToggleSave, onOpenEvent }: Props) {
  const { profile, setProfile } = useApp();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end bg-prussian/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.aside
            onClick={(e) => e.stopPropagation()}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="flex h-full w-full max-w-md flex-col bg-navy shadow-2xl"
            role="dialog"
            aria-label="My events"
          >
            <div className="flex items-center justify-between border-b border-paper/10 px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Icon name="favorite" size={22} filled className="text-cerulean" />
                {profile ? `${profile.name}’s events` : "My events"}
              </h2>
              <div className="flex items-center gap-1">
                {profile && (
                  <button
                    onClick={() => setProfile(null)}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-paper/60 hover:bg-paper/10"
                  >
                    <Icon name="logout" size={18} /> Sign out
                  </button>
                )}
                <button onClick={onClose} className="rounded-full p-2 hover:bg-paper/10" aria-label="Close">
                  <Icon name="close" size={22} />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {profile ? <SavedList saved={saved} onToggleSave={onToggleSave} onOpenEvent={onOpenEvent} /> : <SignIn />}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SignIn() {
  const { client, setProfile } = useApp();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      setProfile(await client.signIn(name));
    } catch {
      setError("Couldn't create a profile. Is the API running?");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-paper/75">
        Save events with the heart, and they’ll be kept here in your own calendar.
      </p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your first name"
        aria-label="Your first name"
        autoFocus
        className="rounded-full bg-paper/[0.06] px-5 py-3 outline-none ring-1 ring-paper/10 focus:ring-cerulean"
      />
      <button
        disabled={busy || !name.trim()}
        className="rounded-full bg-cerulean px-5 py-3 font-semibold transition hover:brightness-110 disabled:opacity-40"
      >
        {busy ? "Creating…" : "Create demo profile"}
      </button>
      {error && <p className="text-sm text-amber-300">{error}</p>}
      <p className="text-xs leading-relaxed text-paper/45">
        This proof of concept uses name-only demo profiles: there’s no password, so don’t save anything private.
      </p>
    </form>
  );
}

function SavedList({
  saved,
  onToggleSave,
  onOpenEvent,
}: Pick<Props, "saved" | "onToggleSave" | "onOpenEvent">) {
  const today = todayISO();
  const upcoming = saved.filter((e) => e.startsAt.slice(0, 10) >= today);
  const past = saved.filter((e) => e.startsAt.slice(0, 10) < today);

  if (saved.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-paper/15 px-6 py-14 text-center">
        <Icon name="favorite" size={34} className="mx-auto mb-3 text-paper/30" />
        <p className="font-bold">No saved events yet</p>
        <p className="mt-1 text-sm text-paper/60">Open any day on the calendar and tap the heart on an event.</p>
      </div>
    );
  }

  const groups = new Map<string, EventItem[]>();
  for (const e of upcoming) {
    const d = e.startsAt.slice(0, 10);
    groups.set(d, [...(groups.get(d) ?? []), e]);
  }

  return (
    <div className="flex flex-col gap-6">
      {[...groups.entries()].map(([day, list]) => (
        <section key={day}>
          <h3 className="mb-2 text-xs tracking-[0.14em] text-paper/50 uppercase">{longDayLabel(day)}</h3>
          <motion.ul className="flex flex-col gap-2" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.04 } } }}>
            {list.map((e) => (
              <EventCard
                key={e.id}
                event={e}
                compact
                selected={false}
                saved
                onSelect={() => onOpenEvent(e)}
                onToggleSave={() => onToggleSave(e)}
              />
            ))}
          </motion.ul>
        </section>
      ))}
      {past.length > 0 && <p className="text-sm text-paper/45">{past.length} past event{past.length > 1 ? "s" : ""} hidden.</p>}
    </div>
  );
}
