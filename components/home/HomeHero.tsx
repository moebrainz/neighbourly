"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
import LagosMap, { type MapPoint } from "@/components/LagosMap";
import Icon from "@/components/explore/Icon";
import AreaCard from "@/components/home/AreaCard";
import HomeSearch, { type SearchArea } from "@/components/home/HomeSearch";
import LagosSketch, { type SketchPin } from "@/components/home/LagosSketch";
import type { NeighbourhoodSummary } from "@/lib/neighbourhoodTypes";
import { centreOf, displayName, f1 } from "@/lib/home";

const LIME = "#57B12D";
const BLACK = "#191919";
const GREY = "#9A9A9A";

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
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const padding = useOverlayPadding(panelRef, cardRef);
  const reviewed = areas.filter((n) => n.overall != null).length;

  const points: MapPoint[] = areas.flatMap((n) => {
    const center = centreOf(n);
    if (!center) return [];
    return [{
      slug: n.slug,
      name: displayName(n.name),
      reviews: n.reviews,
      center,
      score: n.overall,
      color: n.slug === featured?.slug ? LIME : n.overall == null ? GREY : BLACK,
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
      highlight: n.slug === featured?.slug,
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
            selectedSlug={null}
            onSelect={(slug) => router.push(`/neighbourhood/${slug}`)}
            padding={padding}
            fitPoints
            fallback={<LagosSketch pins={pins} showNames />}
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
        {featured && (
          <li>
            <i className="hp-lg-top" aria-hidden /> Highest score so far <b>1</b>
          </li>
        )}
        <li>
          <i className="hp-lg-rev" aria-hidden /> {featured ? "Other reviewed areas" : "Reviewed"} <b>{reviewed - (featured ? 1 : 0)}</b>
        </li>
        <li>
          <i className="hp-lg-listed" aria-hidden /> Listed, not reviewed yet <b>{areas.length - reviewed}</b>
        </li>
      </ul>

      {featured && (
        <div className="hp-hero-card" ref={cardRef}>
          <AreaCard area={featured} />
        </div>
      )}
    </header>
  );
}
