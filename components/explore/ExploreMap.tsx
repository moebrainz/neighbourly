"use client";

import { useMemo } from "react";
import LagosMap, { type MapHighlight, type MapPoint } from "@/components/LagosMap";
import { ICONS } from "./Icon";
import { EMERGENCY_STYLE } from "./AreaDetail";
import { BAND_COLOR, areaCenter, band, displayName, fmt, intentScore, type Area } from "@/lib/explore";
import { LAGOS_BOUNDS } from "@/lib/lagos";
import { EMERGENCY_CATEGORIES } from "@/lib/placeCategories";
import type { Profile } from "@/lib/profiles";

interface Props {
  areas: Area[];
  profile: Profile | null;
  selected: Area | null;
  onSelect: (slug: string) => void;
}

// Position on the schematic map shown when Mapbox can't load.
const position = (n: Area) => {
  const c = areaCenter(n);
  if (!c) return null;
  const { west, east, south, north } = LAGOS_BOUNDS;
  return {
    x: Math.min(96, Math.max(4, ((c[0] - west) / (east - west)) * 100)),
    y: Math.min(92, Math.max(6, ((north - c[1]) / (north - south)) * 100)),
  };
};

export function MapLegend({ profile }: { profile: Profile | null }) {
  return (
    <div className="ex-legend">
      <b>{profile ? `Score for ${profile.label.toLowerCase()}` : "Overall score"}</b>
      <span><i style={{ background: BAND_COLOR.good }} />4.0+ good</span>
      <span><i style={{ background: BAND_COLOR.fair }} />3.0–3.9 fair</span>
      <span><i style={{ background: BAND_COLOR.poor }} />Under 3 poor</span>
      <span><i className="ring" />No reviews yet</span>
    </div>
  );
}

/** The Mapbox map (or a schematic fallback) with one pin per area, coloured by score. */
export default function ExploreMap({ areas, profile, selected, onSelect }: Props) {
  const points: MapPoint[] = useMemo(
    () =>
      areas.flatMap((n) => {
        const center = areaCenter(n);
        if (!center) return [];
        const score = intentScore(n, profile);
        return [{ slug: n.slug, name: displayName(n.name), reviews: n.reviews, center, score, color: BAND_COLOR[band(score)] }];
      }),
    [areas, profile],
  );

  // The selected area's nearest emergency centres, drawn on the map.
  const highlights: MapHighlight[] = useMemo(() => {
    const nearest = selected?.access?.nearest;
    if (!nearest) return [];
    return EMERGENCY_CATEGORIES.flatMap((c) => {
      const p = nearest[c];
      const st = EMERGENCY_STYLE[c];
      return p?.coords
        ? [{ key: c, icon: "", svg: ICONS[st.icon], color: st.color, label: `${st.label}: ${p.name} · ~${p.driveMinutes} min drive`, coords: p.coords }]
        : [];
    });
  }, [selected]);

  return (
    <div className="ex-map" aria-label="Map of Lagos neighbourhoods">
      <div className="ex-map-loading" aria-hidden>Loading map…</div>
      <LagosMap
        points={points}
        selectedSlug={selected?.slug ?? null}
        onSelect={onSelect}
        highlights={highlights}
        fallback={
          <div className="ex-map-fallback">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <path d="M 0 75 Q 20 65 35 70 Q 50 75 60 72 Q 75 68 90 74 L 100 78 L 100 100 L 0 100 Z" fill="#CFE3EE" />
              <path d="M 55 62 Q 60 58 65 60 Q 70 62 72 65 Q 68 68 62 66 Z" fill="#CFE3EE" />
            </svg>
            <p className="ex-map-note">Interactive map unavailable. Showing approximate positions.</p>
            {areas.map((n) => {
              const pos = position(n);
              if (!pos) return null;
              const s = intentScore(n, profile);
              const on = selected?.slug === n.slug;
              return (
                <button
                  type="button"
                  key={n.slug}
                  className={`ex-fpin ${on ? "on" : ""} ${s == null ? "empty" : ""}`}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%`, background: s == null ? "#fff" : BAND_COLOR[band(s)] }}
                  onClick={() => onSelect(n.slug)}
                  aria-label={`${displayName(n.name)}, ${s == null ? "no reviews yet" : `score ${fmt(s)}`}`}
                  aria-pressed={on}
                >
                  {s == null ? "" : fmt(s)}
                </button>
              );
            })}
          </div>
        }
      />
    </div>
  );
}
