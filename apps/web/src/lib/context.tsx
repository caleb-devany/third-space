"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createClient, type Profile, type ThirdSpaceClient } from "@third-space/shared";

interface AppContextValue {
  client: ThirdSpaceClient;
  mode: "api" | "demo" | "unknown";
  profile: Profile | null;
  setProfile: (p: Profile | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const PROFILE_KEY = "third-space:profile";

/**
 * The profile token is the one thing kept across refreshes (so "My events" survives).
 * Filters, dates and address are deliberately not persisted.
 */
function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AppContextValue["mode"]>("unknown");
  const [profile, setProfileState] = useState<Profile | null>(loadProfile);
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  );
  const client = useMemo(
    () => createClient({ baseUrl: process.env.NEXT_PUBLIC_API_URL || null, onModeChange: setMode }),
    [],
  );

  const setProfile = (p: Profile | null) => {
    setProfileState(p);
    try {
      if (p) localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
      else localStorage.removeItem(PROFILE_KEY);
    } catch {
      /* ignore */
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider value={{ client, mode, profile, setProfile }}>{children}</AppContext.Provider>
    </QueryClientProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProviders>");
  return ctx;
}
