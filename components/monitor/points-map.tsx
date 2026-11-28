"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { DivIcon, Map as LeafletMap, Marker } from "leaflet";

import { glyphSvg, OFFSHORE_PATHS, WELL_PATHS } from "./glyphs";

export type MapPoint = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  color: string;
  label: string;
  attention?: boolean;
  labelSide?: string;
  offshore?: boolean;
};

/** White glyph on the status colour: derrick for onshore wells, platform-over-waves for offshore. */
const WELL_SVG = glyphSvg(WELL_PATHS, 16, "#fff");
const OFFSHORE_SVG = glyphSvg(OFFSHORE_PATHS, 17, "#fff");

function wellIcon(L: typeof import("leaflet"), p: MapPoint, selected: boolean): DivIcon {
  const size = selected ? 34 : 28;
  const cls = `well-pin${p.offshore ? " is-offshore" : ""}${selected ? " is-selected" : ""}${p.attention ? " needs-attention" : ""}`;
  return L.divIcon({
    className: "well-marker",
    html: `<div class="${cls}" style="background:${p.color};--pulse-color:${p.color};width:${size}px;height:${size}px">${p.offshore ? OFFSHORE_SVG : WELL_SVG}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    tooltipAnchor: [0, 0],
  });
}

/** Leaflet map with free light-grey tiles; one well icon per point, coloured by status, with its name always shown. */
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
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const markers = useRef<Map<string, Marker>>(new Map());
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(selectedId);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let cancelled = false;
    const markerMap = markers.current;
    void import("leaflet").then((L) => {
      if (cancelled || !el.current || mapRef.current) return;
      leafletRef.current = L;
      const map = L.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors",
        maxZoom: 16,
      }).addTo(map);
      // Labels go on the outer side of each icon (west half → left, east half → right) so they do not run into neighbours.
      const midLng = (Math.min(...points.map((p) => p.lng)) + Math.max(...points.map((p) => p.lng))) / 2;
      for (const p of points) {
        const side = p.labelSide === "left" || p.labelSide === "right" ? p.labelSide : p.lng < midLng ? "left" : "right";
        const m = L.marker([p.lat, p.lng], {
          icon: wellIcon(L, p, p.id === selectedRef.current),
          title: `${p.name}${p.offshore ? " (offshore)" : ""}: ${p.label}`,
          alt: `${p.name}${p.offshore ? " (offshore)" : ""}: ${p.label}`,
          keyboard: true,
          riseOnHover: true,
        })
          .addTo(map)
          .bindTooltip(p.name, {
            permanent: true,
            direction: side,
            offset: side === "left" ? [-20, 0] : [20, 0],
            className: "well-label",
          })
          .on("click", () => onSelectRef.current(p.id))
          .on("keypress", (e) => {
            const key = (e.originalEvent as KeyboardEvent).key;
            if (key === "Enter" || key === " ") onSelectRef.current(p.id);
          });
        if (p.id === selectedRef.current) m.setZIndexOffset(1000);
        markerMap.set(p.id, m);
      }
      map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])).pad(0.06), { maxZoom: 10 });
      mapRef.current = map;
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerMap.clear();
    };
    // points are static seed data; build the map once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    selectedRef.current = selectedId;
    const L = leafletRef.current;
    if (!L) return;
    for (const p of points) {
      const m = markers.current.get(p.id);
      if (!m) continue;
      m.setIcon(wellIcon(L, p, p.id === selectedId));
      m.setZIndexOffset(p.id === selectedId ? 1000 : 0);
    }
  }, [selectedId, points]);

  return <div ref={el} className="h-[520px] w-full rounded-xl overflow-hidden bg-[#E8EAED]" role="region" aria-label="Map of injection points" />;
}
