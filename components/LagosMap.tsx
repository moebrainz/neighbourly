"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import type { Map as MapboxMap, Marker } from "mapbox-gl";
import { useEffect, useRef, useState, type ReactNode } from "react";

export interface MapPoint {
  slug: string;
  name: string;
  reviews: number;
  center: [number, number];
  score: number | null;
  color: string;
}

export interface MapHighlight {
  key: string;
  label: string;
  icon: string;
  coords: [number, number];
}

interface LagosMapProps {
  points: MapPoint[];
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
  /** Extra markers, e.g. the selected area's nearest hospital and police. */
  highlights?: MapHighlight[];
  /** Shown when there's no Mapbox token or the map fails to load. */
  fallback: ReactNode;
}

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
const LAGOS_CENTER: [number, number] = [3.42, 6.52];

export default function LagosMap({
  points,
  selectedSlug,
  onSelect,
  highlights = [],
  fallback,
}: LagosMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; el: HTMLButtonElement }>());
  const highlightMarkers = useRef<Marker[]>([]);
  const mapboxRef = useRef<typeof import("mapbox-gl").default | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(!TOKEN);

  // Create the map once. mapbox-gl touches `window`, so load it on the client.
  useEffect(() => {
    if (!TOKEN || !container.current) return;
    let cancelled = false;
    import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (cancelled || !container.current) return;
        mapboxRef.current = mapboxgl;
        mapboxgl.accessToken = TOKEN;
        const m = new mapboxgl.Map({
          container: container.current,
          style: "mapbox://styles/mapbox/dark-v11",
          center: LAGOS_CENTER,
          zoom: 10,
          attributionControl: true,
        });
        m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
        let loaded = false;
        m.on("load", () => {
          loaded = true;
          setReady(true);
        });
        // A bad token or blocked network stops the style loading: fall back
        // to the schematic map. Errors after load (e.g. one tile) are ignored.
        m.on("error", (e) => {
          console.error("Mapbox error:", e.error);
          if (!loaded && map.current) {
            map.current.remove();
            map.current = null;
            setFailed(true);
          }
        });
        map.current = m;
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      markers.current.forEach(({ marker }) => marker.remove());
      markers.current.clear();
      highlightMarkers.current.forEach((mk) => mk.remove());
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Add, update and remove neighbourhood markers as the data changes.
  useEffect(() => {
    const m = map.current;
    const mapboxgl = mapboxRef.current;
    if (!ready || !m || !mapboxgl) return;

    const seen = new Set<string>();
    for (const p of points) {
      seen.add(p.slug);
      let entry = markers.current.get(p.slug);
      if (!entry) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "mb-pin";
        el.addEventListener("click", () => onSelectRef.current(p.slug));
        const marker = new mapboxgl.Marker({ element: el }).setLngLat(p.center).addTo(m);
        entry = { marker, el };
        markers.current.set(p.slug, entry);
      }
      const isSelected = p.slug === selectedSlug;
      entry.marker.setLngLat(p.center);
      entry.el.textContent = p.score == null ? "–" : p.score.toFixed(1);
      entry.el.title = `${p.name} · ${p.reviews} review${p.reviews === 1 ? "" : "s"}`;
      entry.el.setAttribute("aria-label", `${p.name}, score ${entry.el.textContent}`);
      entry.el.style.borderColor = p.color;
      entry.el.style.color = isSelected ? "#1a1a18" : p.color;
      entry.el.style.background = isSelected ? p.color : "rgba(26,26,24,0.85)";
      entry.el.classList.toggle("mb-pin-selected", isSelected);
    }
    markers.current.forEach((entry, slug) => {
      if (!seen.has(slug)) {
        entry.marker.remove();
        markers.current.delete(slug);
      }
    });
  }, [points, selectedSlug, ready]);

  // Fly to the selected area and show its nearest emergency centres.
  useEffect(() => {
    const m = map.current;
    const mapboxgl = mapboxRef.current;
    if (!ready || !m || !mapboxgl) return;

    highlightMarkers.current.forEach((mk) => mk.remove());
    highlightMarkers.current = highlights.map((h) => {
      const el = document.createElement("div");
      el.className = "mb-place";
      el.textContent = h.icon;
      el.title = h.label;
      return new mapboxgl.Marker({ element: el }).setLngLat(h.coords).addTo(m);
    });

    const sel = points.find((p) => p.slug === selectedSlug);
    if (!sel) return;
    if (highlights.length) {
      const bounds = new mapboxgl.LngLatBounds(sel.center, sel.center);
      highlights.forEach((h) => bounds.extend(h.coords));
      m.fitBounds(bounds, { padding: 80, maxZoom: 14, duration: 800 });
    } else {
      m.flyTo({ center: sel.center, zoom: Math.max(m.getZoom(), 12), duration: 800 });
    }
    // Only re-run when the selection or its highlights change, not on every
    // score change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSlug, highlights, ready]);

  if (failed) return <>{fallback}</>;
  // Mapbox's own CSS sets `position: relative` on the element it draws into,
  // so the sizing lives on a wrapper: the inner element just fills it.
  return (
    <div className="mb-map">
      <div ref={container} className="mb-map-inner" />
    </div>
  );
}
