"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { CircleMarker, Map as LeafletMap } from "leaflet";

export type MapPoint = { id: string; name: string; lat: number; lng: number; color: string; label: string };

/** Leaflet map with free dark tiles; one coloured circle marker per point. Loaded only in the browser. */
export function PointsMap({
  points,
  selectedId,
  onSelect,
}: {
  points: MapPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markers = useRef<Map<string, CircleMarker>>(new Map());
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !el.current || mapRef.current) return;
      const map = L.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors",
        maxZoom: 16,
      }).addTo(map);
      for (const p of points) {
        const m = L.circleMarker([p.lat, p.lng], {
          radius: 10,
          color: "#FFFFFF",
          weight: 2,
          fillColor: p.color,
          fillOpacity: 0.95,
        })
          .addTo(map)
          .bindTooltip(`${p.name} · ${p.label}`, { direction: "top", offset: [0, -8] })
          .on("click", () => onSelectRef.current(p.id));
        markers.current.set(p.id, m);
      }
      map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])).pad(0.3));
      mapRef.current = map;
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markers.current.clear();
    };
    // points are static seed data; build the map once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    for (const [id, m] of markers.current) {
      m.setStyle({ radius: id === selectedId ? 14 : 10, weight: id === selectedId ? 4 : 2 });
      if (id === selectedId) m.bringToFront();
    }
  }, [selectedId]);

  return <div ref={el} className="h-[420px] w-full rounded-2xl overflow-hidden bg-[#0B1526]" role="region" aria-label="Map of injection points" />;
}
