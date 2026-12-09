import { createContext, useContext, useMemo, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createClient,
  useExploreState,
  useSavedEvents,
  type ExploreAction,
  type ExploreState,
  type Profile,
  type ThirdSpaceClient,
} from "@third-space/shared";

/**
 * App-wide state for the mobile app. Explore state (filters, dates, address) lives here
 * so the calendar and day screens share it, and resets when the app restarts, as specced.
 * The profile is kept in memory for the PoC; add expo-secure-store to persist it.
 */
interface AppContextValue {
  client: ThirdSpaceClient;
  mode: "api" | "demo" | "unknown";
  profile: Profile | null;
  setProfile: (p: Profile | null) => void;
  state: ExploreState;
  dispatch: React.Dispatch<ExploreAction>;
}

const AppContext = createContext<AppContextValue | null>(null);

// On a phone, "localhost" is the phone. Put your computer's LAN IP in apps/mobile/.env:
// EXPO_PUBLIC_API_URL=http://192.168.1.23:8000
const API_URL = process.env.EXPO_PUBLIC_API_URL || null;

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AppContextValue["mode"]>("unknown");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );
  const client = useMemo(() => createClient({ baseUrl: API_URL, onModeChange: setMode }), []);
  const [state, dispatch] = useExploreState();

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider value={{ client, mode, profile, setProfile, state, dispatch }}>
        {children}
      </AppContext.Provider>
    </QueryClientProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProviders>");
  return ctx;
}

export function useSaved() {
  const { client, profile } = useApp();
  return useSavedEvents(client, profile);
}
