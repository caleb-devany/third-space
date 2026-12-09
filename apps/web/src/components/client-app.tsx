"use client";

import dynamic from "next/dynamic";
import { LogoMark } from "./logo";

/**
 * The whole app is browser-only: it depends on "today", geolocation, Leaflet and
 * localStorage, none of which exist during server prerendering. Skipping SSR keeps
 * it simple; the splash below is what the server sends.
 */
const App = dynamic(() => import("./app").then((m) => m.App), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh items-center justify-center">
      <div className="flex items-center gap-3 opacity-80">
        <LogoMark size={34} className="animate-pulse text-cerulean" />
        <span className="text-xl font-bold tracking-tight">Third Space</span>
      </div>
    </div>
  ),
});

export function ClientApp() {
  return <App />;
}
