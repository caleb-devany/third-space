"use client";

import { useEffect } from "react";
import { AdvancedMarker, APIProvider, Circle, ColorScheme, Map, useMap } from "@vis.gl/react-google-maps";
import { BOSTON_CENTER, CATEGORY_META, colors } from "@third-space/shared";
import type { EventMapProps } from "./event-map";

// Google Maps (Maps JavaScript API), used while NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set.
// Without a key the app falls back to the Leaflet + CARTO map in event-map.tsx.
// Advanced markers need a Map ID; Google's DEMO_MAP_ID is fine for development.
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";
const MI_TO_M = 1609.34;

export function GoogleEventMap({ events, origin, radiusMi, selectedId, onSelect }: EventMapProps) {
  const center = origin ?? BOSTON_CENTER;
  return (
    <div className="h-full min-h-[320px] overflow-hidden rounded-3xl bg-prussian ring-1 ring-paper/10">
      <APIProvider apiKey={API_KEY}>
        <Map
          className="h-full w-full"
          mapId={MAP_ID}
          colorScheme={ColorScheme.DARK}
          defaultCenter={{ lat: center.lat, lng: center.lng }}
          defaultZoom={12}
          disableDefaultUI
          clickableIcons={false}
          gestureHandling="greedy"
        >
          {origin && (
            <>
              <Circle
                center={{ lat: origin.lat, lng: origin.lng }}
                radius={radiusMi * MI_TO_M}
                strokeColor={colors.cerulean}
                strokeWeight={1}
                fillColor={colors.cerulean}
                fillOpacity={0.06}
                clickable={false}
              />
              <AdvancedMarker position={{ lat: origin.lat, lng: origin.lng }} anchorLeft="-50%" anchorTop="-50%" zIndex={1}>
                <Dot color={colors.cerulean} ring={colors.paper} size={14} label={origin.label} />
              </AdvancedMarker>
            </>
          )}
          {events.map((e) => {
            const selected = String(e.id) === String(selectedId);
            return (
              <AdvancedMarker
                key={String(e.id)}
                position={{ lat: e.venue.lat, lng: e.venue.lng }}
                anchorLeft="-50%"
                anchorTop="-50%"
                zIndex={selected ? 3 : 2}
                onClick={() => onSelect(e.id)}
              >
                <Dot
                  color={CATEGORY_META[e.category].color}
                  ring={selected ? colors.paper : colors.prussianBlue}
                  size={selected ? 22 : 14}
                  ringWidth={selected ? 3 : 2}
                  label={e.title}
                  sublabel={e.venue.name}
                />
              </AdvancedMarker>
            );
          })}
          <FitAndFly events={events} origin={origin} selectedId={selectedId} />
        </Map>
      </APIProvider>
    </div>
  );
}

/** A category-colored dot with a hover label, matching the Leaflet markers. */
function Dot({ color, ring, size, ringWidth = 2, label, sublabel }: {
  color: string; ring: string; size: number; ringWidth?: number; label: string; sublabel?: string;
}) {
  return (
    <div className="group relative" style={{ width: size, height: size }}>
      <div
        className="h-full w-full rounded-full"
        style={{ background: color, boxShadow: `0 0 0 ${ringWidth}px ${ring}` }}
      />
      <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-prussian/95 px-2.5 py-1.5 text-xs text-paper shadow-lg ring-1 ring-paper/10 group-hover:block">
        <strong>{label}</strong>
        {sublabel && <div className="text-paper/70">{sublabel}</div>}
      </div>
    </div>
  );
}

/** Fit all of the day's events on load; pan to an event when one is selected. */
function FitAndFly({ events, origin, selectedId }: Pick<EventMapProps, "events" | "origin" | "selectedId">) {
  const map = useMap();
  const key = events.map((e) => e.id).join(",");

  useEffect(() => {
    if (!map) return;
    const pts = events.map((e) => ({ lat: e.venue.lat, lng: e.venue.lng }));
    if (origin) pts.push({ lat: origin.lat, lng: origin.lng });
    if (pts.length === 1) {
      map.setCenter(pts[0]);
      map.setZoom(14);
    } else if (pts.length > 1) {
      const bounds = new google.maps.LatLngBounds();
      pts.forEach((p) => bounds.extend(p));
      map.fitBounds(bounds, 40);
      // fitBounds has no maxZoom; cap it once the new view settles.
      google.maps.event.addListenerOnce(map, "idle", () => {
        if ((map.getZoom() ?? 0) > 14) map.setZoom(14);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key, origin?.lat, origin?.lng]);

  useEffect(() => {
    if (!map) return;
    const e = events.find((x) => String(x.id) === String(selectedId));
    if (!e) return;
    const target = { lat: e.venue.lat, lng: e.venue.lng };
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) map.setCenter(target);
    else map.panTo(target);
    map.setZoom(Math.max(map.getZoom() ?? 0, 15));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selectedId]);

  return null;
}
