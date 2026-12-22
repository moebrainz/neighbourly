"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import type { Map as MapboxMap, Marker } from "mapbox-gl";
import type { City } from "@/lib/cities";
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
  /** Optional SVG markup (fixed icon markup, never user data) used in place of `icon`. */
  svg?: string;
  /** Colour for the SVG icon. */
  color?: string;
  coords: [number, number];
}

interface CityMapProps {
  /** Fixed for the life of the map: give the component a `key` per city. */
  city: City;
  points: MapPoint[];
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
  /** Extra markers, e.g. the selected area's nearest hospital and police. */
  highlights?: MapHighlight[];
  /** Shown when there's no Mapbox token or the map fails to load. */
  fallback: ReactNode;
  /** Space (px) kept clear on each side, e.g. under a panel laid over the map. With fitPoints it only applies to that first fit. */
  padding?: { top?: number; right?: number; bottom?: number; left?: number };
  /** Zoom to the city's built-up area once they are placed (instead of a fixed zoom). */
  fitPoints?: boolean;
  /** Fly to the selected area when the selection changes. */
  zoomOnSelect?: boolean;
  /** Zoom with the mouse wheel. Turn off where the map fills the page, so the wheel scrolls the page. */
  scrollZoom?: boolean;
}

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

export default function CityMap({
  city,
  points,
  selectedSlug,
  onSelect,
  highlights = [],
  fallback,
  padding,
  fitPoints = false,
  zoomOnSelect = true,
  scrollZoom = true,
}: CityMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; el: HTMLButtonElement }>());
  const highlightMarkers = useRef<Marker[]>([]);
  const mapboxRef = useRef<typeof import("mapbox-gl").default | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [ready, setReady] = useState(false);
  const fitted = useRef(false);
  const [failed, setFailed] = useState(!TOKEN);

  // Create the map once. mapbox-gl touches `window`, so load it on the client.
  useEffect(() => {
    if (!TOKEN || !container.current) return;
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (cancelled || !container.current) return;
        mapboxRef.current = mapboxgl;
        mapboxgl.accessToken = TOKEN;
        const m = new mapboxgl.Map({
          container: container.current,
          style: "mapbox://styles/mapbox/light-v11",
          center: city.center,
          zoom: 10,
          attributionControl: true,
          scrollZoom,
        });
        if (padding && !fitPoints) m.setPadding({ top: 0, right: 0, bottom: 0, left: 0, ...padding });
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
        // Redraw when the container changes size, e.g. when it was hidden
        // (display: none) behind the phone List/Map toggle and is shown again.
        resizeObserver = new ResizeObserver(() => map.current?.resize());
        resizeObserver.observe(container.current);
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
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
      entry.el.style.background = p.color;
      entry.el.style.color = "#fff";
      entry.el.classList.toggle("mb-pin-selected", isSelected);
      entry.el.classList.toggle("mb-pin-empty", p.score == null);
    }
    markers.current.forEach((entry, slug) => {
      if (!seen.has(slug)) {
        entry.marker.remove();
        markers.current.delete(slug);
      }
    });
    if (fitPoints && !fitted.current && points.length > 1) {
      fitted.current = true;
      // Outlying towns (Bwari, Kuje) would shrink the city to a dot, so fit
      // the built-up area; the rest is one zoom out.
      const { west, east, south, north } = city.core;
      const near = points.filter(({ center: [x, y] }) => x >= west && x <= east && y >= south && y <= north);
      const start = (near[0] ?? points[0]).center;
      const bounds = new mapboxgl.LngLatBounds(start, start);
      near.forEach((p) => bounds.extend(p.center));
      const pad = (side: "top" | "right" | "bottom" | "left") => (padding?.[side] ?? 0) + 48;
      m.fitBounds(bounds, { padding: { top: pad("top"), right: pad("right"), bottom: pad("bottom"), left: pad("left") }, duration: 0, maxZoom: 12 });
      // Later camera moves keep clear of the same overlays.
      if (padding) m.setPadding({ top: 0, right: 0, bottom: 0, left: 0, ...padding });
    }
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
      if (h.svg) {
        el.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${h.color ?? "currentColor"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${h.svg}</svg>`;
      } else {
        el.textContent = h.icon;
      }
      el.title = h.label;
      return new mapboxgl.Marker({ element: el }).setLngLat(h.coords).addTo(m);
    });

    const sel = points.find((p) => p.slug === selectedSlug);
    if (!sel || !zoomOnSelect) return;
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
  return <div ref={container} className="mb-map" />;
}
