"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap } from "leaflet";

export type MiniMapPoint = { lat: number; lng: number; color: string; pulse?: boolean };

/** Small, non-interactive preview of the Performance Monitor map: light tiles + status dots at the real positions. */
export function MiniMap({ points }: { points: MiniMapPoint[] }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !el.current || mapRef.current) return;
      const map = L.map(el.current, {
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        touchZoom: false,
      });
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 16,
      }).addTo(map);
      for (const p of points) {
        L.circleMarker([p.lat, p.lng], {
          radius: 5,
          color: "#FFFFFF",
          weight: 1.5,
          fillColor: p.color,
          fillOpacity: 1,
          interactive: false,
        }).addTo(map);
      }
      map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])).pad(0.15));
      mapRef.current = map;
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // points are static seed data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={el} aria-hidden className="pointer-events-none h-full w-full bg-[#E8EAED]" />;
}
