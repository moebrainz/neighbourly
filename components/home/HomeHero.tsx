"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import LagosMap, { type MapPoint } from "@/components/LagosMap";
import Icon from "@/components/explore/Icon";
import AreaCard from "@/components/home/AreaCard";
import HomeSearch, { type SearchArea } from "@/components/home/HomeSearch";
import LagosSketch, { type SketchPin } from "@/components/home/LagosSketch";
import type { NeighbourhoodSummary } from "@/lib/neighbourhoodTypes";
import { LAGOS_BOUNDS } from "@/lib/lagos";
import { centreOf, displayName, f1 } from "@/lib/home";

const LIME = "#57B12D";
const BLACK = "#191919";
const GREY = "#9A9A9A";

/** Rough distance in km between two [lng, lat] points (fine at city scale). */
function km([lng1, lat1]: [number, number], [lng2, lat2]: [number, number]): number {
  const x = (lng2 - lng1) * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
  const y = lat2 - lat1;
  return Math.sqrt(x * x + y * y) * 111.32;
}

const inLagos = ([lng, lat]: [number, number]) =>
  lng >= LAGOS_BOUNDS.west && lng <= LAGOS_BOUNDS.east && lat >= LAGOS_BOUNDS.south && lat <= LAGOS_BOUNDS.north;

type Locating = "idle" | "asking" | "found" | "denied" | "outside" | "failed" | "unsupported";

const LOCATE_MESSAGE: Partial<Record<Locating, string>> = {
  asking: "Finding your location…",
  denied: "Location is turned off for this site in your browser.",
  outside: "You seem to be outside Lagos. CheckArea only covers Lagos for now.",
  failed: "We couldn't get your location just now.",
  unsupported: "Your browser can't share your location.",
};

type Padding = { top?: number; right?: number; bottom?: number; left?: number };

/**
 * Mapbox can't see the panel and card laid over the map, so measure them and
 * keep the pins in the gap between. On narrow screens they sit below the map.
 */
function useOverlayPadding(panel: RefObject<HTMLElement>, card: RefObject<HTMLElement>) {
  const [padding, setPadding] = useState<Padding | null>(null);
  useEffect(() => {
    if (!window.matchMedia("(min-width: 1180px)").matches) return setPadding({});
    const width = window.innerWidth;
    const left = panel.current ? panel.current.getBoundingClientRect().right : 0;
    const right = card.current ? width - card.current.getBoundingClientRect().left : 0;
    setPadding({ left, right, top: 24, bottom: 24 });
  }, [panel, card]);
  return padding;
}

export default function HomeHero({
  areas,
  featured,
}: {
  areas: NeighbourhoodSummary[];
  featured: NeighbourhoodSummary | null;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const padding = useOverlayPadding(panelRef, cardRef);
  const reviewed = areas.filter((n) => n.overall != null).length;

  // Which area the card shows: the highest-scoring one at first, then the one
  // nearest the visitor (if they share their location) or the pin they pick.
  const [selected, setSelected] = useState<string | null>(featured?.slug ?? null);
  const [reason, setReason] = useState<string | undefined>(featured ? "Highest score so far" : undefined);
  const [locating, setLocating] = useState<Locating>("idle");
  const picked = useRef(false);
  const area = areas.find((n) => n.slug === selected) ?? null;

  const pick = (slug: string) => {
    picked.current = true;
    setSelected(slug);
    setReason(undefined);
  };

  const locate = useCallback(
    (auto: boolean) => {
      if (!("geolocation" in navigator)) return setLocating("unsupported");
      setLocating("asking");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const me: [number, number] = [pos.coords.longitude, pos.coords.latitude];
          if (!inLagos(me)) return setLocating("outside");
          let best: { slug: string; d: number } | null = null;
          for (const n of areas) {
            const c = centreOf(n);
            if (!c) continue;
            const d = km(me, c);
            if (!best || d < best.d) best = { slug: n.slug, d };
          }
          if (!best) return setLocating("failed");
          setLocating("found");
          // Don't replace an area the visitor has just picked themselves.
          if (auto && picked.current) return;
          setSelected(best.slug);
          setReason(best.d < 1 ? "Nearest listed area to you" : `Nearest listed area to you, about ${Math.round(best.d)} km away`);
        },
        (err) => setLocating(err.code === err.PERMISSION_DENIED ? "denied" : "failed"),
        { timeout: 10000, maximumAge: 10 * 60 * 1000 },
      );
    },
    [areas],
  );

  // Only ask the browser by itself if the visitor has already allowed location
  // for this site; otherwise wait for them to press the button.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted") locate(true);
      })
      .catch(() => {});
  }, [locate]);

  const points: MapPoint[] = areas.flatMap((n) => {
    const center = centreOf(n);
    if (!center) return [];
    return [{
      slug: n.slug,
      name: displayName(n.name),
      reviews: n.reviews,
      center,
      score: n.overall,
      color: n.slug === selected ? LIME : n.overall == null ? GREY : BLACK,
    }];
  });
  const pins: SketchPin[] = areas.flatMap((n) => {
    const center = centreOf(n);
    if (!center) return [];
    return [{
      slug: n.slug,
      name: displayName(n.name),
      center,
      label: n.overall == null ? "listed, not reviewed yet" : f1(n.overall),
      highlight: n.slug === selected,
      muted: n.overall == null,
    }];
  });
  const searchAreas: SearchArea[] = areas.map(({ slug, name, lga, overall, reviews }) => ({ slug, name, lga, overall, reviews }));

  return (
    <header className="hp-hero">
      <div className="hp-hero-map">
        {padding && (
          <LagosMap
            points={points}
            selectedSlug={selected}
            onSelect={pick}
            padding={padding}
            fitPoints
            zoomOnSelect={false}
            scrollZoom={false}
            fallback={<LagosSketch pins={pins} showNames onSelect={pick} />}
          />
        )}
      </div>

      <div className="hp-hero-panel" ref={panelRef}>
        <p className="hp-eyebrow">Lagos neighbourhood intelligence</p>
        <h1 className="hp-h1">
          Know the street <span className="hp-hl">before you sign.</span>
        </h1>
        <p className="hp-lead">
          Make smarter decisions about where to live, invest or set up your business, with
          neighbourhood insights on safety, power, flooding, transport and everyday amenities.
        </p>
        <HomeSearch areas={searchAreas} />
        <div className="hp-ctas">
          <Link href="/neighbourhood" className="hp-btn">
            Explore neighbourhoods <Icon name="arrow-right" size={16} />
          </Link>
          <Link href="/form" className="hp-btn hp-btn-ghost">
            Share your experience
          </Link>
        </div>
      </div>

      <ul className="hp-legend hp-hero-legend" aria-label="Map key">
        <li>
          <i className="hp-lg-top" aria-hidden /> Shown in the card
        </li>
        <li>
          <i className="hp-lg-rev" aria-hidden /> Reviewed <b>{reviewed}</b>
        </li>
        <li>
          <i className="hp-lg-listed" aria-hidden /> Listed, not reviewed yet <b>{areas.length - reviewed}</b>
        </li>
      </ul>

      {area && (
        <div className="hp-hero-card" ref={cardRef}>
          <AreaCard area={area} note={reason}>
            <div className="hp-near">
              {locating !== "found" && locating !== "asking" && locating !== "unsupported" && (
                <button type="button" onClick={() => locate(false)}>
                  <Icon name="navigation" size={15} /> Show the area nearest me
                </button>
              )}
              <p role="status" aria-live="polite">
                {LOCATE_MESSAGE[locating] ?? ""}
              </p>
            </div>
          </AreaCard>
          <p className="hp-hero-tip">Click any pin on the map to see that area here.</p>
        </div>
      )}
    </header>
  );
}
