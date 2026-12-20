"use client";

import "./HomePage.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import LagosMap, { type MapPoint } from "@/components/LagosMap";
import LagosSketch, { type SketchPin } from "@/components/home/LagosSketch";
import { PROFILES } from "@/lib/profiles";
import {
  CARRIERS,
  SCORE_KEYS,
  type NeighbourhoodSummary,
  type ScoreKey,
} from "@/lib/neighbourhoodTypes";

const LIME = "#57B12D";
const BLACK = "#191919";
const GREY = "#B5B5B5";

// Short tags for an area's strongest and weakest categories.
const GOOD_TAG: Record<ScoreKey, string> = {
  power: "Good power",
  security: "Good security",
  flooding: "Low flood risk",
  roads: "Good roads",
  transport: "Easy transport",
  market: "Good markets",
  network: "Good network",
};
const WEAK_TAG: Record<ScoreKey, string> = {
  power: "Patchy power",
  security: "Security concerns",
  flooding: "Floods",
  roads: "Poor roads",
  transport: "Hard to get around",
  market: "Few markets",
  network: "Weak network",
};

const MEASURES = [
  { icon: "⚡", title: "Power", text: "Hours of supply a day, outages and how much residents rely on generators." },
  { icon: "🔒", title: "Safety", text: "Street safety, patrols and estate security, rated by people who live there." },
  { icon: "🌧", title: "Flooding", text: "How bad the rainy season gets, how deep the water rises and how fast it drains." },
  { icon: "🚑", title: "Emergency access", text: "Drive time on real roads to the nearest hospital, police station and fire station." },
  { icon: "🛒", title: "Amenities", text: "Markets, schools, pharmacies, banks and fuel stations within 1.5 km." },
  { icon: "📶", title: "Mobile network", text: "MTN, Airtel, Glo and 9mobile signal, rated area by area." },
];

const WHY = [
  "Scores come from people who live there, not estate agents",
  "Emergency drive times are measured on real roads with Mapbox",
  "Amenities are counted from OpenStreetMap",
  "Areas with fewer than 3 reviews are marked provisional",
  "Free for everyone, with no paywalls",
];

const RATE_ITEMS = ["⚡ Power", "🔒 Security", "🌧 Flooding", "🛣 Roads", "🚌 Transport", "🛒 Markets", "📶 Network", "🚑 Emergency access"];

const f1 = (v: number) => v.toFixed(1);
const centerOf = (n: NeighbourhoodSummary) => n.center ?? n.access?.center ?? null;

/** The two strongest and the weakest category, as short tags. */
function tagsFor(n: NeighbourhoodSummary): string[] {
  if (!n.scores) return [];
  const sorted = SCORE_KEYS.map((k) => [k, n.scores![k]] as const).sort((a, b) => b[1] - a[1]);
  const tags = sorted.slice(0, 2).map(([k]) => GOOD_TAG[k]);
  const [weakKey, weakVal] = sorted[sorted.length - 1];
  if (weakVal < 3) tags.push(WEAK_TAG[weakKey]);
  return tags;
}

function emergencyLine(n: NeighbourhoodSummary): string | null {
  const near = n.access?.nearest;
  if (!near) return null;
  const parts = [near.hospital && `Hospital ${near.hospital.driveMinutes} min`, near.police && `Police ${near.police.driveMinutes} min`].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

/** Decorative street-grid picture for an area card. */
function StreetTile({ seed }: { seed: number }) {
  let s = seed * 9301 + 49297;
  const rand = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const blocks = [];
  for (let x = 0; x < 6; x++)
    for (let y = 0; y < 4; y++)
      blocks.push(
        <rect key={`${x}-${y}`} x={x * 80 + 8} y={y * 66 + 8} width={60 + rand() * 20} height={50 + rand() * 15} rx="4" opacity={0.5 + rand() * 0.5} className="hp-tile-block" />,
      );
  return (
    <svg viewBox="0 0 470 240" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="470" height="240" className="hp-tile-bg" />
      {blocks}
      <path d={`M0 ${150 + seed * 10} C 120 ${120 - seed * 8}, 260 200, 470 ${110 + seed * 12}`} className="hp-tile-road" />
      <circle cx={190 + seed * 50} cy="130" r="12" fill={LIME} stroke="#fff" strokeWidth="4" />
    </svg>
  );
}

function SectionTitle({ eyebrow, lead, highlight }: { eyebrow: string; lead: string; highlight: string }) {
  return (
    <>
      <p className="hp-eyebrow">{eyebrow}</p>
      <h2 className="hp-h2">
        {lead} <span className="hp-hl">{highlight}</span>
      </h2>
    </>
  );
}

export default function HomePage({ neighbourhoods }: { neighbourhoods: NeighbourhoodSummary[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const reviewed = useMemo(
    () => neighbourhoods.filter((n) => n.overall != null).sort((a, b) => b.overall! - a.overall!),
    [neighbourhoods],
  );
  const featured = reviewed[0] ?? neighbourhoods.find((n) => n.access) ?? null;
  const totalReviews = neighbourhoods.reduce((sum, n) => sum + n.reviews, 0);
  const spotlights = (reviewed.length ? reviewed : neighbourhoods.filter((n) => n.access)).slice(0, 3);

  const mapPoints: MapPoint[] = neighbourhoods.flatMap((n) => {
    const center = centerOf(n);
    if (!center) return [];
    return [{
      slug: n.slug,
      name: n.name,
      reviews: n.reviews,
      center,
      score: n.overall,
      color: n === featured ? LIME : n.overall == null ? GREY : BLACK,
    }];
  });
  const sketchPins: SketchPin[] = neighbourhoods.flatMap((n) => {
    const center = centerOf(n);
    if (!center) return [];
    return [{
      slug: n.slug,
      name: n.name,
      center,
      label: n.overall == null ? "not reviewed yet" : f1(n.overall),
      highlight: n === featured && n.overall != null,
      muted: n.overall == null,
    }];
  });

  const search = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    const match = q
      ? (neighbourhoods.find((n) => n.name.toLowerCase() === q) ??
        neighbourhoods.find((n) => n.name.toLowerCase().includes(q)))
      : undefined;
    router.push(match ? `/neighbourhood/${match.slug}` : "/neighbourhood");
  };

  const hospital = featured?.access?.nearest.hospital ?? null;

  return (
    <div className="hp">
      <nav className="hp-nav">
        <Link href="/" className="hp-brand">
          <i>N</i>NeighbourlyNG
        </Link>
        <div className="hp-links">
          <Link href="/neighbourhood">Explore map</Link>
          <a href="#who">Best for</a>
          <a href="#measure">What we measure</a>
          <a href="#why">How scores work</a>
        </div>
        <Link href="/form" className="hp-btn hp-btn-ghost hp-nav-review">Add a review</Link>
        <Link href="/neighbourhood" className="hp-btn">Find an area</Link>
      </nav>

      <header className="hp-hero">
        <div className="hp-tile hp-tile-intro">
          <p className="hp-eyebrow">.lagos neighbourhood data</p>
          <h1 className="hp-h1">
            <span className="hp-hl">Know the street</span> before you sign
          </h1>
          <p className="hp-lead">
            Resident reviews and map data on safety, power, flooding, emergency access, amenities
            and mobile network for Lagos neighbourhoods.
          </p>
          <form className="hp-search" onSubmit={search} role="search">
            <span aria-hidden>⌕</span>
            <input
              list="hp-areas"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search an area, e.g. Lekki Phase 1"
              aria-label="Search an area"
            />
            <datalist id="hp-areas">
              {neighbourhoods.map((n) => <option key={n.slug} value={n.name} />)}
            </datalist>
            <button type="submit" className="hp-btn">Search</button>
          </form>
        </div>
        <div className="hp-tile hp-tile-map">
          <LagosMap
            points={mapPoints}
            selectedSlug={null}
            onSelect={(slug) => router.push(`/neighbourhood/${slug}`)}
            fallback={<LagosSketch pins={sketchPins} />}
          />
        </div>
        {featured && featured.overall != null ? (
          <Link href={`/neighbourhood/${featured.slug}`} className="hp-tile hp-stat hp-stat-lime">
            <small>Top rated · {featured.name}</small>
            <b>{f1(featured.overall)}</b>
            <span>overall from {featured.reviews} review{featured.reviews === 1 ? "" : "s"}</span>
          </Link>
        ) : (
          <div className="hp-tile hp-stat hp-stat-lime">
            <small>Lagos areas listed</small>
            <b>{neighbourhoods.length || "20+"}</b>
            <span>and growing with every review</span>
          </div>
        )}
        {featured && hospital ? (
          <div className="hp-tile hp-stat">
            <small>🚑 Nearest hospital to {featured.name}</small>
            <b>{hospital.driveMinutes} min</b>
            <span>{hospital.name}, by road</span>
          </div>
        ) : (
          <div className="hp-tile hp-stat">
            <small>🚑 Emergency services timed</small>
            <b>3</b>
            <span>hospital, police and fire station</span>
          </div>
        )}
        {featured?.bestCarrier ? (
          <div className="hp-tile hp-stat hp-stat-dark">
            <small>📶 Best network in {featured.name}</small>
            <b>{featured.bestCarrier}</b>
            <span>as rated by residents</span>
          </div>
        ) : (
          <div className="hp-tile hp-stat hp-stat-dark">
            <small>📶 Mobile networks rated</small>
            <b>{CARRIERS.length}</b>
            <span>{CARRIERS.map((c) => c.label).join(", ")}</span>
          </div>
        )}
      </header>

      <section className="hp-trust">
        <span className="hp-trust-label">Built on open data and real residents</span>
        <span>OpenStreetMap</span>
        <span>Mapbox</span>
        <span>Lagos residents</span>
      </section>

      <section className="hp-section hp-badges">
        {[
          [neighbourhoods.length || "20+", "Lagos areas listed"],
          totalReviews ? [totalReviews, "resident reviews"] : [3, "emergency services timed"],
          [SCORE_KEYS.length + 2, "things scored"],
          [CARRIERS.length, "mobile networks rated"],
          ["100%", "free to use"],
        ].map(([n, label]) => (
          <div key={String(label)} className="hp-badge">
            <b>{n}</b>
            <small>{label}</small>
          </div>
        ))}
      </section>

      <section className="hp-section" id="measure">
        <SectionTitle eyebrow=".what we measure" lead="Everything that matters" highlight="before you move" />
        <div className="hp-measure">
          {MEASURES.map((m) => (
            <div key={m.title} className="hp-card">
              <span className="hp-icon">{m.icon}</span>
              <b>{m.title}</b>
              <p>{m.text}</p>
              <Link href="/neighbourhood" className="hp-more">See the map →</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="hp-section hp-white" id="who">
        <SectionTitle eyebrow=".who it's for" lead="Ranked for what" highlight="you're doing" />
        <div className="hp-three">
          {PROFILES.map((p, i) => (
            <Link key={p.id} href={`/neighbourhood?for=${p.id}`} className={`hp-card${i === 0 ? " hp-card-dark" : ""}`}>
              <span className="hp-icon">{p.icon}</span>
              <b>{p.label}</b>
              <p>{p.blurb}</p>
              <span className="hp-more">See top areas →</span>
            </Link>
          ))}
        </div>
      </section>

      {spotlights.length > 0 && (
        <section className="hp-section">
          <SectionTitle eyebrow=".area spotlights" lead="How Lagos neighbourhoods" highlight="compare" />
          <div className="hp-three">
            {spotlights.map((n, i) => (
              <Link key={n.slug} href={`/neighbourhood/${n.slug}`} className="hp-spot">
                <div className="hp-spot-pic">
                  <StreetTile seed={i + 1} />
                  {n.overall != null && <span className="hp-spot-score">{f1(n.overall)}</span>}
                </div>
                <div className="hp-tags">
                  {tagsFor(n).map((t) => <span key={t}>{t}</span>)}
                </div>
                <b>{n.name}</b>
                <small>
                  {n.lga} LGA · {n.reviews ? `${n.reviews} review${n.reviews === 1 ? "" : "s"}` : "not reviewed yet"}
                </small>
                {emergencyLine(n) && <p>🚑 {emergencyLine(n)}</p>}
                <span className="hp-more">View area →</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="hp-section hp-why" id="why">
        <div>
          <SectionTitle eyebrow=".how scores work" lead="Why people trust" highlight="the scores" />
          <Link href="/neighbourhood" className="hp-btn hp-btn-dark">Explore the map</Link>
        </div>
        <ul>
          {WHY.map((w, i) => (
            <li key={w}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {w}
            </li>
          ))}
        </ul>
      </section>

      <section className="hp-section hp-cover">
        <div>
          <SectionTitle eyebrow=".coverage" lead="Where we" highlight="have data" />
          <p className="hp-sub">
            {reviewed.length} area{reviewed.length === 1 ? "" : "s"} reviewed so far, {neighbourhoods.length - reviewed.length} more listed
            and waiting for residents. Every Lagos LGA is next.
          </p>
          <div className="hp-cover-list">
            {(reviewed.length ? reviewed : neighbourhoods).slice(0, 8).map((n) => (
              <Link key={n.slug} href={`/neighbourhood/${n.slug}`}>
                {n.name} <b>{n.overall != null ? f1(n.overall) : "–"}</b>
              </Link>
            ))}
          </div>
        </div>
        <div className="hp-cover-map">
          <LagosSketch pins={sketchPins} />
        </div>
      </section>

      <section className="hp-section hp-cta">
        <div>
          <SectionTitle eyebrow=".lived in lagos?" lead="Rate your" highlight="neighbourhood" />
          <p className="hp-sub">
            It takes a few minutes. Help the next person avoid the street that floods.
          </p>
        </div>
        <div className="hp-cta-panel">
          <b>What you&apos;ll rate</b>
          <div className="hp-chips">
            {RATE_ITEMS.map((r) => <span key={r}>{r}</span>)}
          </div>
          <Link href="/form" className="hp-btn">Start my review</Link>
        </div>
      </section>

      <footer className="hp-footer">
        <Link href="/" className="hp-brand">
          <i>N</i>NeighbourlyNG
        </Link>
        <p>Lagos neighbourhood data for renters, buyers and businesses.</p>
        <div className="hp-footer-cols">
          <div>
            <b>Explore</b>
            <Link href="/neighbourhood">All areas</Link>
            {PROFILES.map((p) => (
              <Link key={p.id} href={`/neighbourhood?for=${p.id}`}>Best for {p.label.toLowerCase()}</Link>
            ))}
          </div>
          <div>
            <b>NeighbourlyNG</b>
            <Link href="/form">Add a review</Link>
            <a href="#why">How scores work</a>
          </div>
        </div>
        <small>© {new Date().getFullYear()} NeighbourlyNG · Map data © Mapbox © OpenStreetMap</small>
      </footer>
    </div>
  );
}
