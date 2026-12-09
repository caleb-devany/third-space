"use client";

import { useEffect } from "react";
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import { BOSTON_CENTER, CATEGORY_META, colors, type EventItem, type Origin } from "@third-space/shared";

export type EventMapProps = {
  events: EventItem[];
  origin: Origin | null;
  radiusMi: number;
  selectedId: string | number | null;
  onSelect: (id: string | number) => void;
};

// CARTO's dark basemap (OpenStreetMap data). Free for light, non-commercial use with
// attribution: fine for local demos. Revisit (MapTiler, Stadia, Mapbox) before launch.
const TILES = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';
const MI_TO_M = 1609.34;

export function EventMap({ events, origin, radiusMi, selectedId, onSelect }: EventMapProps) {
  const center = origin ?? BOSTON_CENTER;
  return (
    <div className="h-full min-h-[320px] overflow-hidden rounded-3xl ring-1 ring-paper/10">
      <MapContainer center={[center.lat, center.lng]} zoom={12} className="h-full w-full" zoomControl={false}>
        <TileLayer url={TILES} attribution={ATTRIBUTION} />
        {origin && (
          <>
            <Circle
              center={[origin.lat, origin.lng]}
              radius={radiusMi * MI_TO_M}
              pathOptions={{ color: colors.cerulean, weight: 1, fillOpacity: 0.06 }}
            />
            <CircleMarker
              center={[origin.lat, origin.lng]}
              radius={7}
              pathOptions={{ color: colors.paper, weight: 2, fillColor: colors.cerulean, fillOpacity: 1 }}
            >
              <Tooltip direction="top">{origin.label}</Tooltip>
            </CircleMarker>
          </>
        )}
        {events.map((e) => {
          const selected = String(e.id) === String(selectedId);
          const color = CATEGORY_META[e.category].color;
          return (
            <CircleMarker
              key={`${e.id}-${selected}`}
              center={[e.venue.lat, e.venue.lng]}
              radius={selected ? 11 : 7}
              pathOptions={{
                color: selected ? colors.paper : colors.prussianBlue,
                weight: selected ? 3 : 2,
                fillColor: color,
                fillOpacity: 0.95,
              }}
              eventHandlers={{ click: () => onSelect(e.id) }}
            >
              <Tooltip direction="top" offset={[0, -6]}>
                <strong>{e.title}</strong>
                <br />
                {e.venue.name}
              </Tooltip>
            </CircleMarker>
          );
        })}
        <FitAndFly events={events} origin={origin} selectedId={selectedId} />
      </MapContainer>
    </div>
  );
}

/** Fit all of the day's events on load; fly to an event when one is selected. */
function FitAndFly({ events, origin, selectedId }: Pick<EventMapProps, "events" | "origin" | "selectedId">) {
  const map = useMap();
  const key = events.map((e) => e.id).join(",");

  useEffect(() => {
    const pts: [number, number][] = events.map((e) => [e.venue.lat, e.venue.lng]);
    if (origin) pts.push([origin.lat, origin.lng]);
    if (pts.length === 1) map.setView(pts[0], 14);
    else if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 14 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, origin?.lat, origin?.lng]);

  useEffect(() => {
    const e = events.find((x) => String(x.id) === String(selectedId));
    if (e) map.flyTo([e.venue.lat, e.venue.lng], Math.max(map.getZoom(), 15), { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return null;
}
